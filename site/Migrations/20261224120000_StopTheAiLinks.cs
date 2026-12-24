using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Lundqwist.Site.Migrations
{
    /// <inheritdoc />
    // A data-only migration: StopTheAI's repository is public now, and the game can be downloaded.
    public partial class StopTheAiLinks : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(
                "UPDATE PortfolioItems SET GitHubUrl = 'https://github.com/Lundqwist/StopTheAI', " +
                "LinkUrl = '/showcase/files/stoptheai/StopTheAI_1.0.0.0_x64.msix', " +
                "LinkLabel = 'Download for Windows' WHERE Slug = 'stoptheai';");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(
                "UPDATE PortfolioItems SET GitHubUrl = NULL, LinkUrl = NULL, LinkLabel = NULL WHERE Slug = 'stoptheai';");
        }
    }
}
