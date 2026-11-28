namespace AchievementDrift.Core;

// Lo que el panel necesita para avisar de una versión nueva: qué zip ofrecer (V6/V7) y si ASF ya la instalará solo
public sealed record PluginInfo(string Version, int AsfMajorVersion, bool AutoUpdates);
