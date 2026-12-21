using Lundqwist.Site.Models;
using Microsoft.EntityFrameworkCore;

namespace Lundqwist.Site.Data;

// The new site's view of the database. It shares the personal_site database
// with v1 but owns only the PortfolioItems and PageViews tables.
public class SiteDbContext : DbContext
{
    public SiteDbContext(DbContextOptions<SiteDbContext> options) : base(options) { }

    public DbSet<PortfolioItem> PortfolioItems => Set<PortfolioItem>();
    public DbSet<MediaImage> MediaImages => Set<MediaImage>();
    public DbSet<PageView> PageViews => Set<PageView>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        // The Status page's visitor counts: one row per day and page
        modelBuilder.Entity<PageView>(e =>
        {
            e.HasKey(x => new { x.Day, x.Path });
            e.Property(x => x.Path).HasMaxLength(120);
        });

        modelBuilder.Entity<PortfolioItem>(e =>
        {
            // Two items can't share an address
            e.HasIndex(x => x.Slug).IsUnique();
        });

        // MediaImages is created and changed by v1's migrations. Excluding it
        // here means this site's migrations never touch it. The site only reads it.
        modelBuilder.Entity<MediaImage>(e =>
        {
            e.ToTable("MediaImages", t => t.ExcludeFromMigrations());
        });
    }
}
