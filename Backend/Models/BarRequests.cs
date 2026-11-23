namespace Turnikautojams.Models;

public class CreateBarRequest
{
    public string? Name { get; set; }
    public string? Description { get; set; }
    public double? Latitude { get; set; }
    public double? Longitude { get; set; }
}

public class CreateRatingRequest
{
    public string? ClientId { get; set; }
    public int? Rating { get; set; }
}
