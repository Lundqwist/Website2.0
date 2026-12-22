using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Lundqwist.Site.Migrations
{
    /// <inheritdoc />
    // A data-only migration: the site's database moved to MySQL, so lundqwist.se's summary says so.
    public partial class MySqlPortfolioSummary : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(
                "UPDATE PortfolioItems SET Summary = REPLACE(Summary, 'MariaDB', 'MySQL') WHERE Slug = 'lundqwist-se';");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(
                "UPDATE PortfolioItems SET Summary = REPLACE(Summary, 'MySQL', 'MariaDB') WHERE Slug = 'lundqwist-se';");
        }
    }
}
