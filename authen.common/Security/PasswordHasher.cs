using System.Buffers.Binary;
using System.Security.Cryptography;
using System.Text;

namespace authen.common.Security
{
    // One way to hash a password. Adding a stronger algorithm later means adding a class,
    // not changing the callers (Strategy pattern).
    public interface IPasswordAlgorithm
    {
        bool Owns(byte[] hash);
        bool Verify(string password, byte[] hash, byte[] salt);
    }

    // Current algorithm. Stored hash = [version:1][iterations:4][key:32], so the cost can be
    // raised later while every older hash still verifies.
    public sealed class Pbkdf2Algorithm : IPasswordAlgorithm
    {
        public const byte Version = 1;
        public const int Iterations = 210_000;
        private const int KeyLength = 32;
        private const int HeaderLength = 5;
        private const int SaltLength = 16;

        public bool Owns(byte[] hash) => hash.Length == HeaderLength + KeyLength && hash[0] == Version;

        public void Hash(string password, out byte[] hash, out byte[] salt)
        {
            salt = RandomNumberGenerator.GetBytes(SaltLength);
            hash = new byte[HeaderLength + KeyLength];
            hash[0] = Version;
            BinaryPrimitives.WriteInt32BigEndian(hash.AsSpan(1, 4), Iterations);
            Derive(password, salt, Iterations).CopyTo(hash, HeaderLength);
        }

        public bool Verify(string password, byte[] hash, byte[] salt)
        {
            var iterations = ReadIterations(hash);
            return iterations > 0 && CryptographicOperations.FixedTimeEquals(
                Derive(password, salt, iterations), hash.AsSpan(HeaderLength));
        }

        public static int ReadIterations(byte[] hash) => BinaryPrimitives.ReadInt32BigEndian(hash.AsSpan(1, 4));

        private static byte[] Derive(string password, byte[] salt, int iterations) =>
            Rfc2898DeriveBytes.Pbkdf2(password, salt, iterations, HashAlgorithmName.SHA512, KeyLength);
    }

    // The original algorithm of this project. Kept only to verify accounts created before PBKDF2.
    public sealed class LegacyHmacAlgorithm : IPasswordAlgorithm
    {
        public bool Owns(byte[] hash) => hash.Length == 64;

        public bool Verify(string password, byte[] hash, byte[] salt)
        {
            using var hmac = new HMACSHA512(salt);
            return CryptographicOperations.FixedTimeEquals(
                hmac.ComputeHash(Encoding.UTF8.GetBytes(password)), hash);
        }
    }

    public static class PasswordHasher
    {
        private static readonly Pbkdf2Algorithm Current = new();
        private static readonly IPasswordAlgorithm[] Algorithms = { Current, new LegacyHmacAlgorithm() };

        public static void Hash(string password, out byte[] hash, out byte[] salt) =>
            Current.Hash(password, out hash, out salt);

        public static bool Verify(string? password, byte[]? hash, byte[]? salt)
        {
            if (password == null || hash == null || salt == null) return false;
            return Algorithms.FirstOrDefault(a => a.Owns(hash))?.Verify(password, hash, salt) ?? false;
        }

        // True when the hash is valid but weaker than today's setting: re-hash it at the next login.
        public static bool NeedsRehash(byte[] hash) =>
            !Current.Owns(hash) || Pbkdf2Algorithm.ReadIterations(hash) < Pbkdf2Algorithm.Iterations;
    }
}
