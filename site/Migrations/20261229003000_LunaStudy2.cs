using Lundqwist.Site.Data;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Lundqwist.Site.Migrations
{
    /// <inheritdoc />
    // A data-only migration: LunaStudy 2.0.0 in the portfolio, with a new summary and download.
    public partial class LunaStudy2 : Migration
    {
        const string OldSummary =
            "A Windows study program for certification exams, first Microsoft AZ-900. Random questions in sessions, every wrong answer explained at once, and a session is redone until it reaches 90 %. A local language model in Ollama can write fresh questions, and new study material is a Markdown file. .NET 10, WPF and Blazor Hybrid.";

        static void Set(MigrationBuilder migrationBuilder, string version, string summary) => migrationBuilder.Sql(
            $"UPDATE PortfolioItems SET LinkUrl = '/showcase/files/lunastudy/LunaStudy-{version}-win-x64.zip', " +
            $"Summary = '{summary.Replace("'", "''")}' WHERE Slug = 'lunastudy';");

        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder) =>
            Set(migrationBuilder, "2.0.0", SeedData.LunaStudySummary);

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder) =>
            Set(migrationBuilder, "1.1.0", OldSummary);
    }
}
