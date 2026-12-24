using Lundqwist.Site.Data;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Lundqwist.Site.Migrations
{
    /// <inheritdoc />
    // A data-only migration: adds StopTheAI to the portfolio (unless it already exists).
    // (Its longer text is Content/portfolio/stoptheai.md.)
    public partial class StopTheAiPortfolioItem : Migration
    {
        static string Q(string s) => "'" + s.Replace("\\", "\\\\").Replace("'", "''") + "'";

        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(
                "INSERT INTO PortfolioItems (Slug, Title, Summary, ImageUrl, Date, SortOrder) " +
                $"SELECT 'stoptheai', 'StopTheAI', {Q(SeedData.StopTheAiSummary)}, '/images/portfolio/stoptheai.jpg', " +
                "'2026-12-22', 90 " +
                "FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM PortfolioItems WHERE Slug = 'stoptheai');");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("DELETE FROM PortfolioItems WHERE Slug = 'stoptheai';");
        }
    }
}
