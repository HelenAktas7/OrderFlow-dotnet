/*"Confirmed" veya "Admin" gibi elle yazılan string'lerde harf hatası yapmayı engeller,
 veritabanında sabit sayılar olarak tutulmasını sağlar.*/

namespace OrderFlow.Domain.Enums;

public enum OrderStatus
{
    Pending = 1,
    Confirmed = 2,
    Cancelled = 3,
    Failed = 4,
    Preparing = 5,
    Shipped = 6,
    Delivered = 7
}