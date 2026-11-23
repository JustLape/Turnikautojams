using Microsoft.EntityFrameworkCore;

namespace Turnikautojams.Models;

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<Bar> Bars => Set<Bar>();
    public DbSet<Rating> Ratings => Set<Rating>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Bar>(entity =>
        {
            entity.ToTable("bars");
            entity.Property(x => x.Name).HasMaxLength(100).IsRequired();
            entity.Property(x => x.Description).HasMaxLength(500);
            entity.Property(x => x.PhotoUrl).HasMaxLength(500);
        });

        modelBuilder.Entity<Rating>(entity =>
        {
            entity.ToTable("ratings");
            entity.Property(x => x.ClientId).HasMaxLength(64).IsRequired();
            entity.HasIndex(x => new { x.BarId, x.ClientId }).IsUnique();
            entity.HasOne(x => x.Bar)
                .WithMany(x => x.Ratings)
                .HasForeignKey(x => x.BarId)
                .OnDelete(DeleteBehavior.Cascade);
        });
    }
}
