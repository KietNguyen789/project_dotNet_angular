using authen.common.Security;
using System.Security.Cryptography;
using System.Text;
using Xunit;

namespace authen.tests
{
    public class PasswordHasherTests
    {
        [Fact]
        public void New_hash_verifies_only_the_right_password()
        {
            PasswordHasher.Hash("S3cret!", out var hash, out var salt);
            Assert.True(PasswordHasher.Verify("S3cret!", hash, salt));
            Assert.False(PasswordHasher.Verify("s3cret!", hash, salt));
            Assert.False(PasswordHasher.NeedsRehash(hash));
        }

        [Fact]
        public void Same_password_gives_a_different_hash_each_time()
        {
            PasswordHasher.Hash("same", out var first, out _);
            PasswordHasher.Hash("same", out var second, out _);
            Assert.NotEqual(first, second);
        }

        [Fact]
        public void Account_created_before_pbkdf2_still_signs_in_and_is_upgraded()
        {
            using var hmac = new HMACSHA512();
            var hash = hmac.ComputeHash(Encoding.UTF8.GetBytes("old-password"));
            Assert.True(PasswordHasher.Verify("old-password", hash, hmac.Key));
            Assert.False(PasswordHasher.Verify("wrong", hash, hmac.Key));
            Assert.True(PasswordHasher.NeedsRehash(hash));
        }

        [Fact]
        public void Changed_or_missing_hash_is_refused()
        {
            PasswordHasher.Hash("S3cret!", out var hash, out var salt);
            hash[^1] ^= 1;
            Assert.False(PasswordHasher.Verify("S3cret!", hash, salt));
            Assert.False(PasswordHasher.Verify("S3cret!", new byte[10], salt));
            Assert.False(PasswordHasher.Verify(null, hash, salt));
            Assert.False(PasswordHasher.Verify("S3cret!", null, null));
        }
    }
}
