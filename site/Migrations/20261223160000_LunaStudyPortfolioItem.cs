using Lundqwist.Site.Data;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Lundqwist.Site.Migrations
{
    /// <inheritdoc />
    // A data-only migration: adds LunaStudy to the portfolio (unless it already exists).
    // (Its longer text is Content/portfolio/lunastudy.md.)
    public partial class LunaStudyPortfolioItem : Migration
    {
        static string Q(string s) => "'" + s.Replace("\\", "\\\\").Replace("'", "''") + "'";

        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(
                "INSERT INTO PortfolioItems (Slug, Title, Summary, ImageUrl, GitHubUrl, LinkUrl, LinkLabel, Date, SortOrder) " +
                $"SELECT 'lunastudy', 'LunaStudy', {Q(SeedData.LunaStudySummary)}, '/images/portfolio/lunastudy.jpg', " +
                "'https://github.com/Lundqwist/LunaStudy', '/showcase/files/lunastudy/LunaStudy-1.0.0-win-x64.zip', " +
                "'Download for Windows', '2026-12-23', 90 " +
                "FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM PortfolioItems WHERE Slug = 'lunastudy');");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("DELETE FROM PortfolioItems WHERE Slug = 'lunastudy';");
        }
    }
}
