namespace Lundqwist.Site.Models;

// A row in the MediaImages table, which v1's migrations created (images
// uploaded through v1's admin). The site only reads the image bytes and their
// types to serve /media/{id}; only those columns are listed.
public class MediaImage
{
    public int Id { get; set; }
    public string ContentType { get; set; } = "image/webp";
    public byte[] Data { get; set; } = Array.Empty<byte>();
    public string ThumbContentType { get; set; } = "image/webp";
    public byte[] ThumbData { get; set; } = Array.Empty<byte>();
}
