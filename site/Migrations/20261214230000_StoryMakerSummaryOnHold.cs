using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Lundqwist.Site.Migrations
{
    /// <inheritdoc />
    // A data-only migration: StoryMaker's summary no longer says chapters are posted to the WoW characters
    // pages, which were archived on 2026-12-14 (see PortfolioStatusOnHold).
    public partial class StoryMakerSummaryOnHold : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(
                "UPDATE PortfolioItems SET Summary = '" +
                "A Windows program in C# (.NET 8, WinForms) that turns the Lunar Journal into a character''s story. It hands the journal to an AI of your choosing (free and offline through Ollama, or Claude through Anthropic''s C# SDK, OpenAI or Gemini), which writes a chapter as the character''s own memories, years later. Edit it as Markdown with a live preview, add screenshots from the game and sounds, then save it on your PC. Posting it as the next chapter on the WoW characters pages is paused while they are archived.' " +
                "WHERE Slug = 'storymaker';");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(
                "UPDATE PortfolioItems SET Summary = '" +
                "A Windows program in C# (.NET 8, WinForms) that turns the Lunar Journal into a character''s story. It hands the journal to an AI of your choosing (free and offline through Ollama, or Claude through Anthropic''s C# SDK, OpenAI or Gemini), which writes a chapter as the character''s own memories, years later. Edit it as Markdown with a live preview, add screenshots from the game and sounds, then post it as the next chapter on the WoW characters pages, or save it on your PC.' " +
                "WHERE Slug = 'storymaker';");
        }
    }
}
