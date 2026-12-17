using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Lundqwist.Site.Migrations
{
    /// <inheritdoc />
    // A data-only migration: Bacchus Shipping's live demo moved from Azure (free trial ended) to this site's own
    // /bacchusshipping/, and its repository is public now, so the item gets a GitHub button too.
    public partial class BacchusShippingOnLundqwistSe : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(
                "UPDATE PortfolioItems SET Summary = '" +
                "An online drinks shop with home delivery, built as a group project of three: ASP.NET Core 10 Web API, Entity Framework Core and React with TypeScript. Customers order, shop staff prepare, drivers deliver and check ID; age checks, delivery zones, time slots and campaigns are business rules covered by xUnit tests. Live here on lundqwist.se, in Docker on my own NAS, with one-click demo accounts for every role.', " +
                "LinkUrl = 'https://lundqwist.se/bacchusshipping/', LinkLabel = 'Open the live demo', " +
                "GitHubUrl = 'https://github.com/Lundqwist/Bacchus-Shipping' " +
                "WHERE Slug = 'bacchus-shipping';");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(
                "UPDATE PortfolioItems SET Summary = '" +
                "An online drinks shop with home delivery, built as a group project of three: ASP.NET Core 10 Web API, Entity Framework Core and React with TypeScript. Customers order, shop staff prepare, drivers deliver and check ID; age checks, delivery zones, time slots and campaigns are business rules covered by xUnit tests. Live on Azure App Service and Azure SQL, with one-click demo accounts for every role.', " +
                "LinkUrl = 'https://bacchus-shipping.azurewebsites.net', LinkLabel = 'Open the live demo', " +
                "GitHubUrl = NULL " +
                "WHERE Slug = 'bacchus-shipping';");
        }
    }
}
