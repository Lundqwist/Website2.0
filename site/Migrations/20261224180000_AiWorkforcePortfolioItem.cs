using Lundqwist.Site.Data;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Lundqwist.Site.Migrations
{
    /// <inheritdoc />
    // A data-only migration: adds AIWorkforce to the portfolio (unless it already exists).
    // (Its longer text is Content/portfolio/aiworkforce.md.)
    public partial class AiWorkforcePortfolioItem : Migration
    {
        static string Q(string s) => "'" + s.Replace("\\", "\\\\").Replace("'", "''") + "'";

        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(
                "INSERT INTO PortfolioItems (Slug, Title, Summary, ImageUrl, Date, SortOrder) " +
                $"SELECT 'aiworkforce', 'AIWorkforce', {Q(SeedData.AiWorkforceSummary)}, '/images/portfolio/aiworkforce.jpg', " +
                "'2026-12-24', 90 " +
                "FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM PortfolioItems WHERE Slug = 'aiworkforce');");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("DELETE FROM PortfolioItems WHERE Slug = 'aiworkforce';");
        }
    }
}
