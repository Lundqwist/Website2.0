using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Lundqwist.Site.Migrations
{
    /// <inheritdoc />
    // Portfolio items get an optional Status, shown as a badge. On 2026-12-14 the WoW characters site,
    // StoryMaker and the WoW addons were archived: their items say "On hold", and the buttons that went
    // to the WoW characters site (now only a redirect) go to the Lunar Journal project page or are removed.
    public partial class PortfolioStatusOnHold : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "Status",
                table: "PortfolioItems",
                type: "varchar(50)",
                maxLength: 50,
                nullable: true)
                .Annotation("MySql:CharSet", "utf8mb4");

            migrationBuilder.Sql(
                "UPDATE PortfolioItems SET Status = 'On hold' " +
                "WHERE Slug IN ('wow-characters', 'storymaker', 'lunar-journal', 'favorite-items', 'quest-xp-tracker');");
            migrationBuilder.Sql(
                "UPDATE PortfolioItems SET LinkUrl = NULL, LinkLabel = NULL WHERE Slug = 'wow-characters';");
            migrationBuilder.Sql(
                "UPDATE PortfolioItems SET LinkUrl = '/projects/lunar-journal', LinkLabel = 'About the project' " +
                "WHERE Slug = 'storymaker';");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(
                "UPDATE PortfolioItems SET LinkUrl = '/wowcharacters/', LinkLabel = 'Open the pages' WHERE Slug = 'wow-characters';");
            migrationBuilder.Sql(
                "UPDATE PortfolioItems SET LinkUrl = '/wowcharacters/forever/chapter.html?c=gilded-gobsong&n=1', " +
                "LinkLabel = 'Read a chapter' WHERE Slug = 'storymaker';");
            migrationBuilder.DropColumn(
                name: "Status",
                table: "PortfolioItems");
        }
    }
}
