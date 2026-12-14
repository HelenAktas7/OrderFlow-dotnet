/*Domain entity'lerini (User içindeki PasswordHash dahil!) asla 
doğrudan API'den dışarı sızdırmayız. Dışarıya sadece istemcinin görmesi
 gereken veri paketlerini (DTO — Data Transfer Object) record
(değişmez/immutable tip) olarak döneriz*/
namespace OrderFlow.Application.DTOs;

public sealed record AuthResponse(
    Guid UserId,
    string Email,
    string FullName,
    string Role,
    string AccessToken);