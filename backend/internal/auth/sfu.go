package auth

import (
	"crypto/subtle"
	"os"
)

// SFUSecretHeader is the HTTP header the SFU server sends when it opens the
// hub's internal WebSocket channel.
const SFUSecretHeader = "X-SFU-Secret"

// ValidSFUSecret reports whether provided matches the SFU_SHARED_SECRET
// environment variable. It fails closed: if the secret is not configured,
// no connection is accepted as the SFU.
func ValidSFUSecret(provided string) bool {
	expected := os.Getenv("SFU_SHARED_SECRET")
	if expected == "" || provided == "" {
		return false
	}
	return subtle.ConstantTimeCompare([]byte(provided), []byte(expected)) == 1
}
