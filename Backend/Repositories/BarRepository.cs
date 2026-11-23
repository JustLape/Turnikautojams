using Microsoft.EntityFrameworkCore;
using Turnikautojams.Models;

namespace Turnikautojams.Repositories;

public class BarRepository(AppDbContext db) : IBarRepository
{
    public Task<List<Bar>> GetBarsAsync() =>
        db.Bars.Include(x => x.Ratings).OrderBy(x => x.Id).ToListAsync();

    public Task<Bar?> GetBarAsync(int id) =>
        db.Bars.Include(x => x.Ratings).FirstOrDefaultAsync(x => x.Id == id);

    public async Task<Bar> CreateAsync(Bar bar)
    {
        db.Bars.Add(bar);
        await db.SaveChangesAsync();
        return bar;
    }

    public Task<Rating?> GetRatingAsync(int barId, string clientId) =>
        db.Ratings.FirstOrDefaultAsync(x => x.BarId == barId && x.ClientId == clientId);

    public async Task<Rating> AddRatingAsync(Rating rating)
    {
        db.Ratings.Add(rating);
        await db.SaveChangesAsync();
        return rating;
    }

    public Task SaveAsync() => db.SaveChangesAsync();
}
