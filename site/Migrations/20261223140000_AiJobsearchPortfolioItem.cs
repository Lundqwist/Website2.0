using Lundqwist.Site.Data;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Lundqwist.Site.Migrations
{
    /// <inheritdoc />
    // A data-only migration: adds AI Jobsearch to the portfolio (unless it already exists).
    // The repository is private, so there is no GitHub link; the button opens the install steps in the showcase folder.
    // (Its longer text is Content/portfolio/ai-jobsearch.md.)
    public partial class AiJobsearchPortfolioItem : Migration
    {
        static string Q(string s) => "'" + s.Replace("\\", "\\\\").Replace("'", "''") + "'";

        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(
                "INSERT INTO PortfolioItems (Slug, Title, Summary, ImageUrl, LinkUrl, LinkLabel, Date, SortOrder) " +
                $"SELECT 'ai-jobsearch', 'AI Jobsearch', {Q(SeedData.AiJobsearchSummary)}, '/images/portfolio/ai-jobsearch.jpg', " +
                "'/showcase/files/aijobsearch/INSTALL.txt', 'Install steps and download', '2026-12-23', 85 " +
                "FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM PortfolioItems WHERE Slug = 'ai-jobsearch');");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("DELETE FROM PortfolioItems WHERE Slug = 'ai-jobsearch';");
        }
    }
}
