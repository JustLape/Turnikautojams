using Microsoft.EntityFrameworkCore;
using MySqlConnector;
using Turnikautojams.Models;
using Turnikautojams.Repositories;
using Turnikautojams.Services;

var builder = WebApplication.CreateBuilder(args);

builder.WebHost.UseUrls("http://localhost:5080");

builder.Services.AddDbContext<AppDbContext>(options =>
{
    var connectionString = builder.Configuration.GetConnectionString("Default");
    options.UseMySql(connectionString, ServerVersion.Parse("10.11.0-mariadb"));
});

builder.Services.AddControllers();
builder.Services.AddScoped<IBarRepository, BarRepository>();
builder.Services.AddScoped<IBarService, BarService>();

var app = builder.Build();

app.UseDefaultFiles();
app.UseStaticFiles();
app.MapControllers();

using (var scope = app.Services.CreateScope())
{
    var connectionString = app.Configuration.GetConnectionString("Default")
        ?? throw new InvalidOperationException("ConnectionStrings:Default is missing.");
    var connectionBuilder = new MySqlConnectionStringBuilder(connectionString);
    var databaseName = connectionBuilder.Database;
    connectionBuilder.Database = "";

    using (var connection = new MySqlConnection(connectionBuilder.ConnectionString))
    {
        connection.Open();
        using var command = connection.CreateCommand();
        command.CommandText =
            $"CREATE DATABASE IF NOT EXISTS `{databaseName.Replace("`", "``")}` CHARACTER SET utf8mb4;";
        command.ExecuteNonQuery();
    }

    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    db.Database.EnsureCreated();
    SeedData.Initialize(db);
}

app.Run();
