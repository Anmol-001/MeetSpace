// Tests for the hub's connection bookkeeping. They drive Hub.Run through its
// channels only and never touch the database or real sockets.
package ws

import (
	"encoding/json"
	"fmt"
	"sort"
	"testing"
	"time"
)

var barrierN int

func newClient(h *Hub, project, user string) *Client {
	return &Client{Hub: h, Send: make(chan []byte, 256), ProjectID: project, UserID: user, Username: user}
}

// barrier waits until the hub has finished every operation sent before it.
func barrier(h *Hub) {
	barrierN++
	id := fmt.Sprintf("barrier-%d", barrierN)
	h.Register <- newClient(h, id, id)
	time.Sleep(50 * time.Millisecond)
}

// drain returns all queued messages and whether the channel has been closed.
func drain(ch chan []byte) (msgs []WsMessage, closed bool) {
	for {
		select {
		case b, ok := <-ch:
			if !ok {
				return msgs, true
			}
			var m WsMessage
			_ = json.Unmarshal(b, &m)
			msgs = append(msgs, m)
		default:
			return msgs, false
		}
	}
}

func lastPresence(t *testing.T, msgs []WsMessage) []string {
	t.Helper()
	for i := len(msgs) - 1; i >= 0; i-- {
		if msgs[i].Type == "presence_update" {
			var p struct {
				Users []UserPresence `json:"users"`
			}
			_ = json.Unmarshal(msgs[i].Payload, &p)
			var ids []string
			for _, u := range p.Users {
				ids = append(ids, u.UserID)
			}
			sort.Strings(ids)
			return ids
		}
	}
	t.Fatal("no presence_update received")
	return nil
}

func has(msgs []WsMessage, typ string) bool {
	for _, m := range msgs {
		if m.Type == typ {
			return true
		}
	}
	return false
}

func editorUpdate() []byte {
	return []byte(`{"type":"editor_update","payload":{"fileId":"f1","content":"hello"}}`)
}

// Same user opens project B while still connected to project A (second tab,
// or switching projects before the old socket closed).
func TestCrossProjectSwitch(t *testing.T) {
	h := NewHub()
	go h.Run()
	a, b := newClient(h, "A", "u1"), newClient(h, "A", "u2")
	h.Register <- a
	h.Register <- b
	a2 := newClient(h, "B", "u1")
	h.Register <- a2
	barrier(h)

	// Another member edits in project A, then the old tab's socket closes.
	h.Broadcast <- &Message{ProjectID: "A", Data: editorUpdate(), Sender: b}
	h.Unregister <- a
	barrier(h)

	if _, ok := h.Clients["A"]["u1"]; ok {
		t.Fatal("old connection is still listed in project A")
	}
	if h.UserMap["u1"] != a2 || h.Clients["B"]["u1"] != a2 {
		t.Fatal("new connection is not the registered one")
	}
	if _, closed := drain(a.Send); !closed {
		t.Fatal("old connection's channel was not closed")
	}
	bMsgs, _ := drain(b.Send)
	if got := lastPresence(t, bMsgs); len(got) != 1 || got[0] != "u2" {
		t.Fatalf("project A presence should show only u2, got %v", got)
	}
}

// Page refresh: same user reconnects to the same project.
func TestSameProjectReconnect(t *testing.T) {
	h := NewHub()
	go h.Run()
	a, b := newClient(h, "A", "u1"), newClient(h, "A", "u2")
	h.Register <- a
	h.Register <- b
	a2 := newClient(h, "A", "u1")
	h.Register <- a2
	barrier(h)
	h.Unregister <- a // old socket finally closes
	barrier(h)
	h.Broadcast <- &Message{ProjectID: "A", Data: editorUpdate(), Sender: b}
	barrier(h)

	if h.Clients["A"]["u1"] != a2 || h.Clients["A"]["u2"] != b || h.UserMap["u1"] != a2 {
		t.Fatal("project A membership is wrong after reconnect")
	}
	if msgs, _ := drain(a2.Send); !has(msgs, "editor_update") {
		t.Fatal("reconnected client did not receive the edit")
	}
	if _, closed := drain(a.Send); !closed {
		t.Fatal("old connection's channel was not closed")
	}
}

// A message that the old connection sent just before being replaced is still
// queued; the hub must not reply to the closed connection.
func TestStaleSenderIgnored(t *testing.T) {
	h := NewHub()
	go h.Run()
	a := newClient(h, "A", "u1")
	h.Register <- a
	a2 := newClient(h, "A", "u1")
	h.Register <- a2
	// Put f1 in the hub's in-memory state so file requests never reach the DB.
	h.Broadcast <- &Message{ProjectID: "A", Data: editorUpdate(), Sender: a2}
	barrier(h)
	drain(a2.Send)
	h.Broadcast <- &Message{ProjectID: "A", Data: []byte(`{"type":"request_file_content","payload":{"fileId":"f1"}}`), Sender: a}
	barrier(h)

	if msgs, _ := drain(a2.Send); has(msgs, "editor_update") {
		t.Fatal("reply meant for the old connection reached the new one")
	}
	// The hub is still alive and serving the current connection.
	h.Broadcast <- &Message{ProjectID: "A", Data: []byte(`{"type":"request_file_content","payload":{"fileId":"f1"}}`), Sender: a2}
	barrier(h)
	if msgs, _ := drain(a2.Send); !has(msgs, "editor_update") {
		t.Fatal("current connection did not get its file content")
	}
}

// Switching projects ends the user's voice session in the old project.
func TestSFUToldOnProjectSwitch(t *testing.T) {
	h := NewHub()
	go h.Run()
	sfu := newClient(h, "sfu-internal-channel", "sfu")
	h.Register <- sfu
	h.Register <- newClient(h, "A", "u1")
	h.Register <- newClient(h, "B", "u1")
	barrier(h)
	msgs, _ := drain(sfu.Send)
	if !has(msgs, "webrtc_disconnect") {
		t.Fatal("SFU was not told that u1 left project A")
	}
}

// Ordinary use is unchanged: edits reach other members, leaving updates presence.
func TestNormalFlow(t *testing.T) {
	h := NewHub()
	go h.Run()
	a, b := newClient(h, "A", "u1"), newClient(h, "A", "u2")
	h.Register <- a
	h.Register <- b
	h.Broadcast <- &Message{ProjectID: "A", Data: editorUpdate(), Sender: a}
	barrier(h)
	if msgs, _ := drain(b.Send); !has(msgs, "editor_update") {
		t.Fatal("other member did not receive the edit")
	}
	if msgs, _ := drain(a.Send); has(msgs, "editor_update") {
		t.Fatal("sender received its own edit")
	}
	h.Unregister <- a
	barrier(h)
	bMsgs, _ := drain(b.Send)
	if got := lastPresence(t, bMsgs); len(got) != 1 || got[0] != "u2" {
		t.Fatalf("presence should show only u2, got %v", got)
	}
	h.Unregister <- b
	barrier(h)
	if _, ok := h.Clients["A"]; ok {
		t.Fatal("empty project room was not removed")
	}
}
