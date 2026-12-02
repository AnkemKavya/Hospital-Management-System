using DotNetEnv;

namespace MediReach.API.Extensions;

public static class EnvLoader
{
    public static void LoadEnvironmentVariables()
    {
        var candidates = new[]
        {
            Path.Combine(Directory.GetCurrentDirectory(), ".env"),
            Path.GetFullPath(Path.Combine(Directory.GetCurrentDirectory(), "..", ".env")),
            Path.GetFullPath(Path.Combine(Directory.GetCurrentDirectory(), "..", "..", ".net_backend", ".env")),
            Path.GetFullPath(Path.Combine(Directory.GetCurrentDirectory(), "..", ".net_backend", ".env")),
        };

        foreach (var path in candidates.Where(File.Exists))
        {
            Env.Load(path);

            // Handle optional whitespace around '=' (e.g. mongodb_URL ="...") safely without overwriting loaded keys.
            foreach (var rawLine in File.ReadAllLines(path))
            {
                var line = rawLine.Trim();
                if (string.IsNullOrWhiteSpace(line) || line.StartsWith('#'))
                {
                    continue;
                }

                var eqIdx = line.IndexOf('=');
                if (eqIdx <= 0)
                {
                    continue;
                }

                var key = line[..eqIdx].Trim();
                var val = line[(eqIdx + 1)..].Trim();
                if ((val.StartsWith('"') && val.EndsWith('"')) || (val.StartsWith('\'') && val.EndsWith('\'')))
                {
                    val = val[1..^1];
                }

                if (string.IsNullOrEmpty(Environment.GetEnvironmentVariable(key)) && !string.IsNullOrEmpty(val))
                {
                    Environment.SetEnvironmentVariable(key, val);
                }
            }
        }
    }

    public static string GetFirst(params string[] keys)
    {
        foreach (var key in keys)
        {
            var value = Environment.GetEnvironmentVariable(key);
            if (!string.IsNullOrWhiteSpace(value))
            {
                return value.Trim();
            }
        }
        return string.Empty;
    }
}
