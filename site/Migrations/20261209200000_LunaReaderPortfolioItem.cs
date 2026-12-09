using Lundqwist.Site.Data;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Lundqwist.Site.Migrations
{
    /// <inheritdoc />
    // A data-only migration: adds LunaReader (Android, Windows and VR) to the portfolio (unless it already exists).
    // The repository is private, so there is no GitHub link. (Its longer text is Content/portfolio/lunareader.md.)
    public partial class LunaReaderPortfolioItem : Migration
    {
        static string Q(string s) => "'" + s.Replace("\\", "\\\\").Replace("'", "''") + "'";

        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(
                "INSERT INTO PortfolioItems (Slug, Title, Summary, ImageUrl, Date, SortOrder) " +
                $"SELECT 'lunareader', 'LunaReader', {Q(SeedData.LunaReaderSummary)}, '/images/portfolio/lunareader.jpg', " +
                "'2026-12-09', 75 " +
                "FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM PortfolioItems WHERE Slug = 'lunareader');");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("DELETE FROM PortfolioItems WHERE Slug = 'lunareader';");
        }
    }
}
