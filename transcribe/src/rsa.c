#include <string.h>
#include <stdio.h>
#include "sha256.h"

/* RSA-2048 PKCS#1 v1.5 SHA-256 signature verification (Montgomery modexp, e = 65537). */

#define L 64   /* 2048-bit */

typedef unsigned int u32;
typedef unsigned long long u64;

static int hexval(char c)
{
    if (c >= '0' && c <= '9') return c - '0';
    if (c >= 'a' && c <= 'f') return c - 'a' + 10;
    if (c >= 'A' && c <= 'F') return c - 'A' + 10;
    return -1;
}

static int parse_hex_be(const char *hex, u32 *out, int limbs)
{
    int n = (int)strlen(hex), i, byte;
    unsigned char buf[L*4];
    int nb = 0;
    if (n % 2) return 0;
    if (n / 2 > (int)sizeof(buf)) return 0;
    for (i = 0; i < n; i += 2){
        int hi = hexval(hex[i]), lo = hexval(hex[i+1]);
        if (hi < 0 || lo < 0) return 0;
        buf[nb++] = (unsigned char)((hi << 4) | lo);
    }
    memset(out, 0, limbs * sizeof(u32));
    for (i = 0; i < nb; i++){
        byte = buf[nb - 1 - i];
        out[i/4] |= ((u32)byte) << (8 * (i % 4));
    }
    return 1;
}

static void from_bytes_be(const unsigned char *b, int len, u32 *out)
{
    int i;
    memset(out, 0, L * sizeof(u32));
    for (i = 0; i < len; i++){
        int idx = len - 1 - i;
        out[i/4] |= ((u32)b[idx]) << (8 * (i % 4));
    }
}

static void to_bytes_be(const u32 *a, unsigned char *out)
{
    int i;
    for (i = 0; i < L*4; i++){
        out[L*4 - 1 - i] = (unsigned char)((a[i/4] >> (8 * (i % 4))) & 0xFF);
    }
}

static int cmp(const u32 *a, const u32 *b)
{
    int i;
    for (i = L - 1; i >= 0; i--){
        if (a[i] > b[i]) return 1;
        if (a[i] < b[i]) return -1;
    }
    return 0;
}

static void sub(u32 *a, const u32 *b)
{
    int i; u64 borrow = 0;
    for (i = 0; i < L; i++){
        u64 cur = (u64)a[i] - b[i] - borrow;
        a[i] = (u32)cur;
        borrow = (cur >> 32) & 1;
    }
}

/* z = a*2 mod n */
static void dbl_mod(u32 *a, const u32 *n)
{
    int i; u32 carry = 0;
    for (i = 0; i < L; i++){
        u32 nv = (a[i] << 1) | carry;
        carry = a[i] >> 31;
        a[i] = nv;
    }
    if (carry || cmp(a, n) >= 0) sub(a, n);
}

static u32 n0inv_calc(const u32 *n)
{
    u32 inv = 1, i;
    for (i = 0; i < 5; i++) inv *= 2 - n[0] * inv;   /* inverse mod 2^32 */
    return (u32)(0 - inv);
}

/* z = x*y*R^-1 mod n  (CIOS) */
static void mont_mul(u32 *z, const u32 *x, const u32 *y, const u32 *n, u32 n0inv)
{
    u32 t[L+2];
    int i, j;
    memset(t, 0, sizeof(t));
    for (i = 0; i < L; i++){
        u64 c = 0;
        for (j = 0; j < L; j++){
            c += (u64)x[j] * y[i] + t[j];
            t[j] = (u32)c;
            c >>= 32;
        }
        c += t[L];
        t[L] = (u32)c;
        t[L+1] = (u32)(c >> 32);

        u32 m = t[0] * n0inv;
        c = 0;
        for (j = 0; j < L; j++){
            c += (u64)m * n[j] + t[j];
            if (j) t[j-1] = (u32)c;
            c >>= 32;
        }
        c += t[L];
        t[L-1] = (u32)c;
        t[L] = t[L+1] + (u32)(c >> 32);
    }
    memcpy(z, t, L * sizeof(u32));
    if (t[L] || cmp(z, n) >= 0) sub(z, n);
}

static int rsa_verify_sha256(const char *mod_hex, const unsigned char *sig, int siglen, const unsigned char *msg, unsigned int msglen)
{
    static const unsigned char DIGESTINFO[19] = {
        0x30,0x31,0x30,0x0d,0x06,0x09,0x60,0x86,0x48,0x01,0x65,0x03,0x04,0x02,0x01,0x05,0x00,0x04,0x20 };
    u32 n[L], s[L], r[L], acc[L], tmp[L], one[L], R2[L];
    unsigned char em[L*4], want[L*4], hash[32];
    u32 n0inv;
    int i, k;

    if (siglen != L*4) return 0;
    if (!parse_hex_be(mod_hex, n, L)) return 0;
    if (n[0] & 1) { } else return 0;

    from_bytes_be(sig, siglen, s);
    if (cmp(s, n) >= 0) return 0;

    n0inv = n0inv_calc(n);

    /* R mod n: start at 1, double 2048 times */
    memset(r, 0, sizeof(r)); r[0] = 1;
    for (i = 0; i < L*32; i++) dbl_mod(r, n);
    /* R2 mod n: double R another 2048 times */
    memcpy(R2, r, sizeof(r));
    for (i = 0; i < L*32; i++) dbl_mod(R2, n);

    /* acc = s * R mod n */
    mont_mul(acc, s, R2, n, n0inv);

    /* e = 65537 = 2^16 + 1 : 16 squarings then multiply by acc */
    memcpy(tmp, acc, sizeof(acc));
    for (i = 0; i < 16; i++){
        mont_mul(tmp, tmp, tmp, n, n0inv);
    }
    mont_mul(tmp, tmp, acc, n, n0inv);

    /* back to normal: multiply by 1 */
    memset(one, 0, sizeof(one)); one[0] = 1;
    mont_mul(tmp, tmp, one, n, n0inv);
    to_bytes_be(tmp, em);

    /* expected EM = 00 01 FF..FF 00 DigestInfo hash */
    sha256_buf(msg, msglen, hash);
    memset(want, 0, sizeof(want));
    k = L*4;
    want[0] = 0x00; want[1] = 0x01;
    {
        int tlen = (int)sizeof(DIGESTINFO) + 32;
        int ps = k - 3 - tlen;
        if (ps < 8) return 0;
        memset(want + 2, 0xFF, ps);
        want[2 + ps] = 0x00;
        memcpy(want + 3 + ps, DIGESTINFO, sizeof(DIGESTINFO));
        memcpy(want + 3 + ps + sizeof(DIGESTINFO), hash, 32);
    }
    {
        unsigned char diff = 0;
        for (i = 0; i < k; i++) diff |= (unsigned char)(em[i] ^ want[i]);
        return diff == 0;
    }
}

/* ---------- base64 + license blob ---------- */
static const char B64[] = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

static int b64_decode(const char *in, int inlen, unsigned char *out, int outcap)
{
    int i, n = 0; unsigned int buf = 0; int bits = 0;
    for (i = 0; i < inlen; i++){
        char c = in[i];
        int v;
        if (c == '=' || c == '\n' || c == '\r' || c == ' ') continue;
        const char *p = strchr(B64, c);
        if (!p) return -1;
        v = (int)(p - B64);
        buf = (buf << 6) | (unsigned int)v;
        bits += 6;
        if (bits >= 8){
            bits -= 8;
            if (n >= outcap) return -1;
            out[n++] = (unsigned char)((buf >> bits) & 0xFF);
        }
    }
    return n;
}

/*
 * License text format:  base64(payload) "." base64(signature)
 * payload is plain text:  name\nemail\ndate
 * Returns 1 if the signature verifies with the built-in public key.
 */
int LicenseVerify(const char *text, const char *mod_hex)
{
    const char *dot = strchr(text, '.');
    char payload[1024];
    unsigned char sig[L*4];
    int plen, slen, i;
    if (!dot) return 0;
    plen = b64_decode(text, (int)(dot - text), (unsigned char*)payload, sizeof(payload) - 1);
    if (plen <= 0) return 0;
    payload[plen] = 0;
    for (i = 0; i < plen; i++) if (payload[i] == '\r') payload[i] = ' ';
    slen = b64_decode(dot + 1, (int)strlen(dot + 1), sig, sizeof(sig));
    if (slen != L*4) return 0;
    return rsa_verify_sha256(mod_hex, sig, slen, (const unsigned char*)payload, (unsigned int)plen);
}
