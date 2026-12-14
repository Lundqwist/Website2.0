using Lundqwist.Site.Data;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Lundqwist.Site.Migrations
{
    /// <inheritdoc />
    // A data-only migration: adds Urworld to the portfolio (unless it already exists).
    // The repository is private, so there is no GitHub link; the button opens https://urworld.lundqwist.se.
    // (Its longer text is Content/portfolio/urworld.md.)
    public partial class UrworldPortfolioItem : Migration
    {
        static string Q(string s) => "'" + s.Replace("\\", "\\\\").Replace("'", "''") + "'";

        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(
                "INSERT INTO PortfolioItems (Slug, Title, Summary, ImageUrl, LinkUrl, LinkLabel, Date, SortOrder) " +
                $"SELECT 'urworld', 'Urworld', {Q(SeedData.UrworldSummary)}, '/images/portfolio/urworld.jpg', " +
                "'https://urworld.lundqwist.se', 'Visit the Urworld site', '2026-12-12', 80 " +
                "FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM PortfolioItems WHERE Slug = 'urworld');");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("DELETE FROM PortfolioItems WHERE Slug = 'urworld';");
        }
    }
}
