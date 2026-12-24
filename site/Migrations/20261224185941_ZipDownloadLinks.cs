using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Lundqwist.Site.Migrations
{
    /// <inheritdoc />
    // A data-only migration: the portfolio buttons of AIWorkforce, AI Jobsearch and LunaStudy download the current zips.
    public partial class ZipDownloadLinks : Migration
    {
        static void Link(MigrationBuilder migrationBuilder, string slug, string url) => migrationBuilder.Sql(
            $"UPDATE PortfolioItems SET LinkUrl = '{url}', LinkLabel = 'Download for Windows' WHERE Slug = '{slug}';");

        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            Link(migrationBuilder, "aiworkforce", "/showcase/files/aiworkforce/AIWorkforce-1.0.0-win-x64.zip");
            Link(migrationBuilder, "ai-jobsearch", "/showcase/files/aijobsearch/AIJobsearch-1.1.0-win-x64.zip");
            Link(migrationBuilder, "lunastudy", "/showcase/files/lunastudy/LunaStudy-1.1.0-win-x64.zip");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("UPDATE PortfolioItems SET LinkUrl = NULL, LinkLabel = NULL WHERE Slug = 'aiworkforce';");
            migrationBuilder.Sql("UPDATE PortfolioItems SET LinkUrl = '/showcase/files/aijobsearch/INSTALL.txt', LinkLabel = 'Install steps and download' WHERE Slug = 'ai-jobsearch';");
            Link(migrationBuilder, "lunastudy", "/showcase/files/lunastudy/LunaStudy-1.0.0-win-x64.zip");
        }
    }
}
