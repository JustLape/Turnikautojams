using Turnikautojams.Models;

namespace Turnikautojams.Services;

public interface IBarService
{
    Task<List<BarDto>> GetBarsAsync();
    Task<(BarDto? Bar, Dictionary<string, string>? Errors, int Status)> CreateBarAsync(CreateBarRequest request);
    Task<(BarDto? Bar, Dictionary<string, string>? Errors, int Status)> RateBarAsync(int id, CreateRatingRequest request);
}
