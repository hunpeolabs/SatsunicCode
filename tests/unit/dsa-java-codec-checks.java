package feedcode.runner;

import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;

/** Owned JSON data only. No Solution class is loaded, compiled or evaluated. */
class CodecChecks {
    private static int checks;
    private static void yes(boolean result) { checks++; if (!result) throw new AssertionError("Owned codec check failed"); }
    private static Object parse(String value) { return JsonCodec.parse(value.getBytes(StandardCharsets.UTF_8)); }
    private static void rejects(Runnable work) {
        checks++;
        try { work.run(); } catch (IllegalArgumentException expected) { return; }
        throw new AssertionError("Expected rejection");
    }
    public static void main(String[] args) {
        yes(parse("123") instanceof Long);
        yes(parse("1.25") instanceof Double);
        yes(parse("9223372036854775807").equals(Long.MAX_VALUE));
        yes(parse("-9223372036854775808").equals(Long.MIN_VALUE));
        yes(parse("{\"a\":null,\"b\":[1,true,\"hello\"]}") instanceof LinkedHashMap<?, ?>);
        yes(parse("[1,2]") instanceof ArrayList<?>);
        yes(parse("\"\\uD83D\\uDE00\"").equals("😀"));
        for (String raw : new String[]{"", "01", "-", "1.", "1e", "1e+", "NaN", "Infinity", "1e999", "9223372036854775808",
            "true false", "[1,]", "{\"a\":1,}", "{\"a\":null,\"a\":1}", "\"\\uD800\"", "\"\\uDC00\"", "\"\\u１２３４\"", "\"\n\""}) {
            rejects(() -> parse(raw));
        }
        rejects(() -> JsonCodec.parse(new byte[]{(byte)0xff}));
        rejects(() -> JsonCodec.serialize(Double.NaN));
        rejects(() -> JsonCodec.serialize(Double.POSITIVE_INFINITY));
        rejects(() -> JsonCodec.serialize("\uD800"));
        rejects(() -> JsonCodec.serialize("a".repeat(65535)));
        rejects(() -> JsonCodec.serialize("é".repeat(32768)));
        List<Object> cycle = new ArrayList<>(); cycle.add(cycle);
        rejects(() -> JsonCodec.serialize(cycle));
        String deep = "[".repeat(34) + "null" + "]".repeat(34);
        rejects(() -> parse(deep));
        Object parsed = parse("{\"text\":\"a\\n😀\",\"values\":[1,-2.5,null]}");
        yes(parse(new String(JsonCodec.serialize(parsed), StandardCharsets.UTF_8)).equals(parsed));
        yes(new String(JsonCodec.serialize(new int[]{1,2}), StandardCharsets.UTF_8).equals("[1,2]"));
        System.out.println("OWNED_DATA_CODEC_CHECKS_PASSED " + checks);
    }
}
