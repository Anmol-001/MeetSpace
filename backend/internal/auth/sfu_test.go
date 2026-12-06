package auth

import "testing"

func TestValidSFUSecret(t *testing.T) {
	t.Setenv("SFU_SHARED_SECRET", "")
	if ValidSFUSecret("") || ValidSFUSecret("anything") {
		t.Fatal("must reject everything when the secret is not configured")
	}
	t.Setenv("SFU_SHARED_SECRET", "s3cret-value")
	cases := map[string]bool{"s3cret-value": true, "": false, "s3cret-valu": false, "s3cret-value!": false, "wrong": false}
	for in, want := range cases {
		if got := ValidSFUSecret(in); got != want {
			t.Fatalf("ValidSFUSecret(%q) = %v, want %v", in, got, want)
		}
	}
}
