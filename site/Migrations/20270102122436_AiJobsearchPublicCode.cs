using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Lundqwist.Site.Migrations
{
    /// <inheritdoc />
    // A data-only migration: AI Jobsearch has a public copy of its code now.
    public partial class AiJobsearchPublicCode : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(
                "UPDATE PortfolioItems SET GitHubUrl = 'https://github.com/Lundqwist/AI-Jobsearch-public' " +
                "WHERE Slug = 'ai-jobsearch';");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(
                "UPDATE PortfolioItems SET GitHubUrl = NULL WHERE Slug = 'ai-jobsearch';");
        }
    }
}
