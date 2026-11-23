namespace Turnikautojams.Models;

public static class SeedData
{
    public static void Initialize(AppDbContext db)
    {
        if (db.Bars.Any())
        {
            return;
        }

        var bars = new[]
        {
            new Bar
            {
                Name = "Vingio parko skersiniai",
                Description = "Trys skirtingo aukščio skersiniai prie bėgimo tako.",
                Latitude = 54.6836,
                Longitude = 25.2393,
                PhotoUrl = "photos/bar-1.jpg",
                CreatedAt = DateTime.UtcNow
            },
            new Bar
            {
                Name = "Skersiniai prie Baltojo tilto",
                Description = "Du skersiniai šalia upės.",
                Latitude = 54.6928,
                Longitude = 25.2912,
                PhotoUrl = "photos/bar-2.jpg",
                CreatedAt = DateTime.UtcNow
            },
            new Bar
            {
                Name = "Kiemo skersinis Žirmūnuose",
                Description = null,
                Latitude = 54.7082,
                Longitude = 25.2996,
                PhotoUrl = null,
                CreatedAt = DateTime.UtcNow
            }
        };

        db.Bars.AddRange(bars);
        db.SaveChanges();

        db.Ratings.AddRange(
            new Rating { BarId = bars[0].Id, ClientId = "seed-client-1", Value = 4, CreatedAt = DateTime.UtcNow },
            new Rating { BarId = bars[0].Id, ClientId = "seed-client-2", Value = 5, CreatedAt = DateTime.UtcNow },
            new Rating { BarId = bars[1].Id, ClientId = "seed-client-3", Value = 3, CreatedAt = DateTime.UtcNow },
            new Rating { BarId = bars[1].Id, ClientId = "seed-client-4", Value = 4, CreatedAt = DateTime.UtcNow },
            new Rating { BarId = bars[1].Id, ClientId = "seed-client-5", Value = 4, CreatedAt = DateTime.UtcNow });
        db.SaveChanges();
    }
}
