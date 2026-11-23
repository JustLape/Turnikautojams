using Turnikautojams.Models;

namespace Turnikautojams.Repositories;

public interface IBarRepository
{
    Task<List<Bar>> GetBarsAsync();
    Task<Bar?> GetBarAsync(int id);
    Task<Bar> CreateAsync(Bar bar);
    Task<Rating?> GetRatingAsync(int barId, string clientId);
    Task<Rating> AddRatingAsync(Rating rating);
    Task SaveAsync();
}
