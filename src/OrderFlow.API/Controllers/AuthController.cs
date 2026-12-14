using Microsoft.AspNetCore.Mvc;
using OrderFlow.Application.Abstractions;
using OrderFlow.Application.DTOs;
using OrderFlow.Application.Features.Auth;
using Microsoft.AspNetCore.Authorization;
using System.Security.Claims;

namespace OrderFlow.API.Controllers;

public sealed record RegisterRequest(
    string Email,
    string FullName,
    string Password);

public sealed record LoginRequest(
    string Email,
    string Password);

[ApiController]
[Route("api/auth")]
public sealed class AuthController : ControllerBase
{
    private readonly ICommandHandler<RegisterCommand, AuthResponse> _registerHandler;
    private readonly ICommandHandler<LoginCommand, AuthResponse> _loginHandler;

    public AuthController(
        ICommandHandler<RegisterCommand, AuthResponse> registerHandler,
        ICommandHandler<LoginCommand, AuthResponse> loginHandler)
    {
        _registerHandler = registerHandler;
        _loginHandler = loginHandler;
    }

    [HttpPost("register")]
    public async Task<ActionResult<AuthResponse>> Register(
        [FromBody] RegisterRequest request,
        CancellationToken cancellationToken)
    {
        var result = await _registerHandler.HandleAsync(
            new RegisterCommand(
                request.Email,
                request.FullName,
                request.Password),
            cancellationToken);

        return StatusCode(StatusCodes.Status201Created, result);
    }

    [HttpPost("login")]
    public async Task<ActionResult<AuthResponse>> Login(
        [FromBody] LoginRequest request,
        CancellationToken cancellationToken)
    {
        var result = await _loginHandler.HandleAsync(
            new LoginCommand(request.Email, request.Password),
            cancellationToken);

        return Ok(result);
    }
    [Authorize]
    [HttpGet("me")]
    public IActionResult Me()
    {
       return Ok(new
      {
        UserId = User.FindFirstValue(ClaimTypes.NameIdentifier),
        Email = User.FindFirstValue("email")
            ?? User.FindFirstValue(ClaimTypes.Email),
        Role = User.FindFirstValue(ClaimTypes.Role)
     });
    }
}