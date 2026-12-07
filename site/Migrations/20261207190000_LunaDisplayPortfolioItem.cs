using Lundqwist.Site.Data;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Lundqwist.Site.Migrations
{
    /// <inheritdoc />
    // A data-only migration: adds LunaDisplay to the portfolio (unless it already exists). The repository is
    // private, so there is no GitHub link. (Its longer text is Content/portfolio/lunadisplay.md.)
    public partial class LunaDisplayPortfolioItem : Migration
    {
        static string Q(string s) => "'" + s.Replace("\\", "\\\\").Replace("'", "''") + "'";

        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(
                "INSERT INTO PortfolioItems (Slug, Title, Summary, ImageUrl, Date, SortOrder) " +
                $"SELECT 'lunadisplay', 'LunaDisplay', {Q(SeedData.LunaDisplaySummary)}, '/images/portfolio/lunadisplay.jpg', " +
                "'2026-12-07', 70 " +
                "FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM PortfolioItems WHERE Slug = 'lunadisplay');");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("DELETE FROM PortfolioItems WHERE Slug = 'lunadisplay';");
        }
    }
}
