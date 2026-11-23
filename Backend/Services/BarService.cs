using Turnikautojams.Models;
using Turnikautojams.Repositories;

namespace Turnikautojams.Services;

public class BarService(IBarRepository repository) : IBarService
{
    public async Task<List<BarDto>> GetBarsAsync()
    {
        var bars = await repository.GetBarsAsync();
        return bars.Select(ToDto).ToList();
    }

    public async Task<(BarDto? Bar, Dictionary<string, string>? Errors, int Status)> CreateBarAsync(CreateBarRequest request)
    {
        var errors = new Dictionary<string, string>();
        var name = request.Name?.Trim();
        var description = request.Description?.Trim();

        if (string.IsNullOrEmpty(name))
            errors["name"] = "Įveskite pavadinimą.";
        else if (name.Length > 100)
            errors["name"] = "Pavadinimas turi būti ne ilgesnis kaip 100 simbolių.";

        if (description != null && description.Length > 500)
            errors["description"] = "Aprašymas turi būti ne ilgesnis kaip 500 simbolių.";
        if (request.Latitude is null || request.Latitude < -90 || request.Latitude > 90)
            errors["latitude"] = "Platuma turi būti skaičius nuo -90 iki 90.";
        if (request.Longitude is null || request.Longitude < -180 || request.Longitude > 180)
            errors["longitude"] = "Ilguma turi būti skaičius nuo -180 iki 180.";

        if (errors.Count > 0)
            return (null, errors, 400);

        var bar = await repository.CreateAsync(new Bar
        {
            Name = name!,
            Description = string.IsNullOrEmpty(description) ? null : description,
            Latitude = request.Latitude!.Value,
            Longitude = request.Longitude!.Value,
            PhotoUrl = null,
            CreatedAt = DateTime.UtcNow
        });

        return (ToDto(bar), null, 201);
    }

    public async Task<(BarDto? Bar, Dictionary<string, string>? Errors, int Status)> RateBarAsync(int id, CreateRatingRequest request)
    {
        var errors = new Dictionary<string, string>();

        if (request.Rating is null || request.Rating < 1 || request.Rating > 5)
            errors["rating"] = "Įvertinimas turi būti sveikasis skaičius nuo 1 iki 5.";

        if (string.IsNullOrWhiteSpace(request.ClientId) || request.ClientId.Length > 64)
            errors["clientId"] = "Trūksta naršyklės identifikatoriaus.";

        if (errors.Count > 0)
            return (null, errors, 400);

        var bar = await repository.GetBarAsync(id);
        if (bar is null)
            return (null, new Dictionary<string, string> { ["id"] = "Skersinis nerastas." }, 404);

        var existing = await repository.GetRatingAsync(id, request.ClientId!.Trim());
        if (existing is null)
        {
            await repository.AddRatingAsync(new Rating
            {
                BarId = id,
                ClientId = request.ClientId.Trim(),
                Value = request.Rating!.Value,
                CreatedAt = DateTime.UtcNow
            });
        }
        else
        {
            existing.Value = request.Rating!.Value;
            existing.CreatedAt = DateTime.UtcNow;
            await repository.SaveAsync();
        }

        bar = await repository.GetBarAsync(id);
        return (ToDto(bar!), null, 200);
    }

    private static BarDto ToDto(Bar bar)
    {
        var values = bar.Ratings;
        var count = values.Count;
        var average = count == 0
            ? null
            : (double?)Math.Round(values.Average(x => x.Value), 1, MidpointRounding.AwayFromZero);

        return new BarDto
        {
            Id = bar.Id,
            Name = bar.Name,
            Description = bar.Description,
            Latitude = bar.Latitude,
            Longitude = bar.Longitude,
            PhotoUrl = bar.PhotoUrl,
            AverageRating = average,
            RatingCount = count
        };
    }
}
