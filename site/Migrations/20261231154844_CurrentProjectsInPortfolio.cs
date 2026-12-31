using Lundqwist.Site.Data;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Lundqwist.Site.Migrations
{
    /// <inheritdoc />
    // A data-only migration for the new Projects page: adds AI Council and ReincarnatedHero to the
    // portfolio (unless they already exist), marks AIWorkforce as ongoing and Urworld as on hold, and
    // points Urworld's button at its own site again, since it is no longer on the Projects page.
    public partial class CurrentProjectsInPortfolio : Migration
    {
        static string Q(string s) => "'" + s.Replace("\\", "\\\\").Replace("'", "''") + "'";

        static void Add(MigrationBuilder migrationBuilder, string slug, string title, string summary, string date, int sortOrder) =>
            migrationBuilder.Sql(
                "INSERT INTO PortfolioItems (Slug, Title, Summary, ImageUrl, Status, Date, SortOrder) " +
                $"SELECT '{slug}', '{title}', {Q(summary)}, '/images/portfolio/{slug}.jpg', 'Ongoing', '{date}', {sortOrder} " +
                $"FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM PortfolioItems WHERE Slug = '{slug}');");

        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            Add(migrationBuilder, "ai-council", "AI Council", SeedData.AiCouncilSummary, "2026-12-30", 90);
            Add(migrationBuilder, "reincarnatedhero", "ReincarnatedHero", SeedData.ReincarnatedHeroSummary, "2026-12-24", 95);
            migrationBuilder.Sql("UPDATE PortfolioItems SET Status = 'Ongoing' WHERE Slug = 'aiworkforce';");
            migrationBuilder.Sql(
                "UPDATE PortfolioItems SET Status = 'On hold', LinkUrl = 'https://urworld.lundqwist.se', " +
                "LinkLabel = 'Visit the Urworld site' WHERE Slug = 'urworld';");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("DELETE FROM PortfolioItems WHERE Slug IN ('ai-council', 'reincarnatedhero');");
            migrationBuilder.Sql("UPDATE PortfolioItems SET Status = NULL WHERE Slug = 'aiworkforce';");
            migrationBuilder.Sql(
                "UPDATE PortfolioItems SET Status = NULL, LinkUrl = '/projects#urworld', " +
                "LinkLabel = 'See it on the Projects page' WHERE Slug = 'urworld';");
        }
    }
}
