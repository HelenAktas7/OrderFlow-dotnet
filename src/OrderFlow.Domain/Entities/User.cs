using OrderFlow.Domain.Common;
using OrderFlow.Domain.Enums;
using OrderFlow.Domain.Exceptions;
/*Kullanıcı varlığı. private set sayesinde dışarıdan kimse user.Email = "" diyemez (Encapsulation). 
Parametresiz private User() constructor'ı ise EF Core'un veritabanından okurken nesneyi yaratabilmesi için gereklidir.*/
namespace OrderFlow.Domain.Entities;

public sealed class User : BaseEntity
{
    public string Email { get; private set; } = string.Empty;
    public string FullName { get; private set; } = string.Empty;
    public string PasswordHash { get; private set; } = string.Empty;
    public UserRole Role { get; private set; }

    private User() { }

    public User(string email, string fullName, string passwordHash, UserRole role = UserRole.Customer)
    {
        if (string.IsNullOrWhiteSpace(email))
            throw new DomainException("INVALID_EMAIL", "E-posta adresi boş olamaz.");

        if (string.IsNullOrWhiteSpace(fullName))
            throw new DomainException("INVALID_NAME", "Ad soyad boş olamaz.");

        if (string.IsNullOrWhiteSpace(passwordHash))
            throw new DomainException("INVALID_PASSWORD", "Şifre hash'i boş olamaz.");

        Email = email.Trim().ToLowerInvariant();
        FullName = fullName.Trim();
        PasswordHash = passwordHash;
        Role = role;
    }
}