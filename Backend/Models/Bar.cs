namespace Turnikautojams.Models;

public class Bar
{
    public int Id { get; set; }
    public string Name { get; set; } = "";
    public string? Description { get; set; }
    public double Latitude { get; set; }
    public double Longitude { get; set; }
    public string? PhotoUrl { get; set; }
    public DateTime CreatedAt { get; set; }
    public ICollection<Rating> Ratings { get; set; } = new List<Rating>();
}
