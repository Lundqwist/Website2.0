using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Lundqwist.Site.Migrations
{
    /// <inheritdoc />
    // A data-only migration: Bacchus Shipping's live demo was taken offline on 2026-12-17, so its portfolio
    // item loses the demo button and the sentence about it. The GitHub button stays.
    public partial class BacchusShippingDemoOffline : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(
                "UPDATE PortfolioItems SET Summary = '" +
                "An online drinks shop with home delivery, built as a group project of three: ASP.NET Core 10 Web API, Entity Framework Core and React with TypeScript. Customers order, shop staff prepare, drivers deliver and check ID; age checks, delivery zones, time slots and campaigns are business rules covered by xUnit tests.', " +
                "LinkUrl = NULL, LinkLabel = NULL " +
                "WHERE Slug = 'bacchus-shipping';");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(
                "UPDATE PortfolioItems SET Summary = '" +
                "An online drinks shop with home delivery, built as a group project of three: ASP.NET Core 10 Web API, Entity Framework Core and React with TypeScript. Customers order, shop staff prepare, drivers deliver and check ID; age checks, delivery zones, time slots and campaigns are business rules covered by xUnit tests. Live here on lundqwist.se, in Docker on my own NAS, with one-click demo accounts for every role.', " +
                "LinkUrl = 'https://lundqwist.se/bacchusshipping/', LinkLabel = 'Open the live demo' " +
                "WHERE Slug = 'bacchus-shipping';");
        }
    }
}
