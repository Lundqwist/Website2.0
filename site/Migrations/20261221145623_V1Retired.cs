using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Lundqwist.Site.Migrations
{
    /// <inheritdoc />
    // A data-only migration: the first version (v1) was retired, so its portfolio item loses the
    // link to /v1/ and points to the v1-final tag, and lundqwist.se's summary no longer says v1 runs.
    public partial class V1Retired : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(
                "UPDATE PortfolioItems SET Summary = 'This site: a React (Vite) front end on a C# / ASP.NET Core 8 minimal API with Entity Framework Core and MariaDB. It also acts as the front door for my other apps, passing their addresses on with YARP. It replaced the first version of the site, which was retired in December 2026. Self-hosted in Docker on a Synology NAS.' WHERE Slug = 'lundqwist-se';");
            migrationBuilder.Sql(
                "UPDATE PortfolioItems SET Summary = 'My first personal site, retired in December 2026 (the code is kept on GitHub): CV in English and Swedish with PDF export, stories, projects and gaming pages, and an admin area for editing it all. Built with C#, ASP.NET Core 8 MVC, Entity Framework Core and MariaDB, and hosted at home on a Synology NAS.', " +
                "GitHubUrl = 'https://github.com/Lundqwist/Website2.0/tree/v1-final/v1', " +
                "LinkUrl = NULL, LinkLabel = NULL WHERE Slug = 'lundqwist-se-v1';");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(
                "UPDATE PortfolioItems SET Summary = 'This site: a React (Vite) front end on a C# / ASP.NET Core 8 minimal API with Entity Framework Core and MariaDB. It also acts as the front door for my other apps, passing their addresses on with YARP, and keeps the first version of the site running under /v1. Self-hosted in Docker on a Synology NAS.' WHERE Slug = 'lundqwist-se';");
            migrationBuilder.Sql(
                "UPDATE PortfolioItems SET Summary = 'My first personal site: CV in English and Swedish with PDF export, stories, projects and gaming pages, and an admin area for editing it all. Built with C#, ASP.NET Core 8 MVC, Entity Framework Core and MariaDB, and hosted at home on a Synology NAS.', " +
                "GitHubUrl = 'https://github.com/Lundqwist/Website2.0/tree/main/v1', " +
                "LinkUrl = '/v1/', LinkLabel = 'Open the first version' WHERE Slug = 'lundqwist-se-v1';");
        }
    }
}
