using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Lundqwist.Site.Migrations
{
    /// <inheritdoc />
    // A data-only migration: the site moved to .NET 10, so lundqwist.se's summary says so.
    public partial class DotNet10PortfolioSummary : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(
                "UPDATE PortfolioItems SET Summary = 'This site: a React (Vite) front end on a C# / ASP.NET Core 10 minimal API with Entity Framework Core and MariaDB. It also acts as the front door for my other apps, passing their addresses on with YARP. It replaced the first version of the site, which was retired in December 2026. Self-hosted in Docker on a Synology NAS.' WHERE Slug = 'lundqwist-se';");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(
                "UPDATE PortfolioItems SET Summary = 'This site: a React (Vite) front end on a C# / ASP.NET Core 8 minimal API with Entity Framework Core and MariaDB. It also acts as the front door for my other apps, passing their addresses on with YARP. It replaced the first version of the site, which was retired in December 2026. Self-hosted in Docker on a Synology NAS.' WHERE Slug = 'lundqwist-se';");
        }
    }
}
