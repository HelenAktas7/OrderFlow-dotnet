/*IPasswordHasher & IJwtTokenGenerator: Şifre hash'leme ve JWT 
üretimi soyutlaması. 
ICacheService: Redis cache işlemleri soyutlaması (Get, Set, Remove).*/
using OrderFlow.Domain.Entities;

namespace OrderFlow.Application.Abstractions;

public interface IPasswordHasher
{
    string Hash(string password);
    bool Verify(string password, string passwordHash);
}

public interface IJwtTokenGenerator
{
    string GenerateToken(User user);
}