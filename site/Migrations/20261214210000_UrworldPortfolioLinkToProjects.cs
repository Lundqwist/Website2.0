using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Lundqwist.Site.Migrations
{
    /// <inheritdoc />
    // A data-only migration: Urworld's portfolio button now goes to its entry on the Projects page
    // (/projects#urworld) instead of straight to https://urworld.lundqwist.se.
    public partial class UrworldPortfolioLinkToProjects : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(
                "UPDATE PortfolioItems SET LinkUrl = '/projects#urworld', LinkLabel = 'See it on the Projects page' " +
                "WHERE Slug = 'urworld';");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(
                "UPDATE PortfolioItems SET LinkUrl = 'https://urworld.lundqwist.se', LinkLabel = 'Visit the Urworld site' " +
                "WHERE Slug = 'urworld';");
        }
    }
}
