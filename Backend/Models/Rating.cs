namespace Turnikautojams.Models;

public class Rating
{
    public int Id { get; set; }
    public int BarId { set; get; }
    public Bar Bar { get; set; } = null!;
    public string ClientId { get; set; } = "";
    public int Value { get; set; }
    public DateTime CreatedAt { get; set; }
}
