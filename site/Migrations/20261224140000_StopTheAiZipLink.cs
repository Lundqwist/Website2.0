using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Lundqwist.Site.Migrations
{
    /// <inheritdoc />
    // A data-only migration: StopTheAI's download button now gives the zip, which runs without installing.
    public partial class StopTheAiZipLink : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(
                "UPDATE PortfolioItems SET LinkUrl = '/showcase/files/stoptheai/StopTheAI_1.0.0.0_x64.zip' " +
                "WHERE Slug = 'stoptheai';");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(
                "UPDATE PortfolioItems SET LinkUrl = '/showcase/files/stoptheai/StopTheAI_1.0.0.0_x64.msix' " +
                "WHERE Slug = 'stoptheai';");
        }
    }
}
