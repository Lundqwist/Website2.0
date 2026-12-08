using Lundqwist.Site.Data;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Lundqwist.Site.Migrations
{
    /// <inheritdoc />
    // A data-only migration: adds Bacchus Shipping to the portfolio (unless it already exists), with a button to
    // the live demo on Azure. The repository is private, so there is no GitHub link.
    // (Its longer text is Content/portfolio/bacchus-shipping.md.)
    public partial class BacchusShippingPortfolioItem : Migration
    {
        static string Q(string s) => "'" + s.Replace("\\", "\\\\").Replace("'", "''") + "'";

        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(
                "INSERT INTO PortfolioItems (Slug, Title, Summary, ImageUrl, LinkUrl, LinkLabel, Date, SortOrder) " +
                $"SELECT 'bacchus-shipping', 'Bacchus Shipping', {Q(SeedData.BacchusShippingSummary)}, " +
                "'/images/portfolio/bacchus-shipping.jpg', 'https://bacchus-shipping.azurewebsites.net', 'Open the live demo', " +
                "'2026-12-01', 60 " +
                "FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM PortfolioItems WHERE Slug = 'bacchus-shipping');");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("DELETE FROM PortfolioItems WHERE Slug = 'bacchus-shipping';");
        }
    }
}