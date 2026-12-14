using FluentValidation;
using OrderFlow.Application.Abstractions;
using OrderFlow.Application.DTOs;
using OrderFlow.Domain.Entities;
using OrderFlow.Domain.Enums;
using OrderFlow.Domain.Exceptions;

namespace OrderFlow.Application.Features.Auth;

public sealed record RegisterCommand(string Email, string FullName, string Password);

public sealed class RegisterCommandValidator : AbstractValidator<RegisterCommand>
{
    public RegisterCommandValidator()
    {
        RuleFor(x => x.Email).NotEmpty().EmailAddress().MaximumLength(150);
        RuleFor(x => x.FullName).NotEmpty().MinimumLength(2).MaximumLength(120);
        RuleFor(x => x.Password).NotEmpty().MinimumLength(6).MaximumLength(100);
    }
}

public sealed class RegisterCommandHandler : ICommandHandler<RegisterCommand, AuthResponse>
{
    private readonly IUserRepository _users;
    private readonly IPasswordHasher _hasher;
    private readonly IJwtTokenGenerator _jwt;
    private readonly IUnitOfWork _unitOfWork;
    private readonly IValidator<RegisterCommand> _validator;

    public RegisterCommandHandler(
        IUserRepository users,
        IPasswordHasher hasher,
        IJwtTokenGenerator jwt,
        IUnitOfWork unitOfWork,
        IValidator<RegisterCommand> validator)
    {
        _users = users;
        _hasher = hasher;
        _jwt = jwt;
        _unitOfWork = unitOfWork;
        _validator = validator;
    }

    public async Task<AuthResponse> HandleAsync(
        RegisterCommand command,
        CancellationToken cancellationToken = default)
    {
        var validation = await _validator.ValidateAsync(command, cancellationToken);
        if (!validation.IsValid)
            throw new ValidationException(validation.Errors);

        var normalizedEmail = command.Email.Trim().ToLowerInvariant();
        var existing = await _users.GetByEmailAsync(normalizedEmail, cancellationToken);
        if (existing is not null)
            throw new DomainException("EMAIL_ALREADY_EXISTS", "Bu e-posta adresi zaten kayıtlı.");

        var passwordHash = _hasher.Hash(command.Password);
        var user = new User(normalizedEmail, command.FullName, passwordHash, UserRole.Customer);

        await _users.AddAsync(user, cancellationToken);
        await _unitOfWork.SaveChangesAsync(cancellationToken);

        var token = _jwt.GenerateToken(user);
        return new AuthResponse(user.Id, user.Email, user.FullName, user.Role.ToString(), token);
    }
}

public sealed record LoginCommand(string Email, string Password);

public sealed class LoginCommandValidator : AbstractValidator<LoginCommand>
{
    public LoginCommandValidator()
    {
        RuleFor(x => x.Email).NotEmpty().EmailAddress();
        RuleFor(x => x.Password).NotEmpty();
    }
}

public sealed class LoginCommandHandler : ICommandHandler<LoginCommand, AuthResponse>
{
    private readonly IUserRepository _users;
    private readonly IPasswordHasher _hasher;
    private readonly IJwtTokenGenerator _jwt;
    private readonly IValidator<LoginCommand> _validator;

    public LoginCommandHandler(
        IUserRepository users,
        IPasswordHasher hasher,
        IJwtTokenGenerator jwt,
        IValidator<LoginCommand> validator)
    {
        _users = users;
        _hasher = hasher;
        _jwt = jwt;
        _validator = validator;
    }

    public async Task<AuthResponse> HandleAsync(
        LoginCommand command,
        CancellationToken cancellationToken = default)
    {
        var validation = await _validator.ValidateAsync(command, cancellationToken);
        if (!validation.IsValid)
            throw new ValidationException(validation.Errors);

        var user = await _users.GetByEmailAsync(command.Email.Trim().ToLowerInvariant(), cancellationToken);
        if (user is null || !_hasher.Verify(command.Password, user.PasswordHash))
            throw new DomainException("INVALID_CREDENTIALS", "E-posta veya şifre hatalı.");

        var token = _jwt.GenerateToken(user);
        return new AuthResponse(user.Id, user.Email, user.FullName, user.Role.ToString(), token);
    }
}