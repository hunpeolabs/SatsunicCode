import java.util.*;
public class Solution {
    @SuppressWarnings("unchecked") static Map<String,Object> obj(Object x) { return (Map<String,Object>)x; }
    @SuppressWarnings("unchecked") static List<Object> list(Object x) { return (List<Object>)x; }
    static long num(Object x) { return ((Number)x).longValue(); }
    static String str(Object x) { return (String)x; }
    static long[] arr(Object x) { List<Object> a=list(x); long[] r=new long[a.size()]; for(int i=0;i<r.length;i++)r[i]=num(a.get(i)); return r; }
    static List<Object> boxed(long[] a) { List<Object> r=new ArrayList<>(); for(long x:a)r.add(x);return r; }

    public static Object solve(Object data) {
        Map<String,Object> d=obj(data);
String s=str(d.get("text"));boolean[] dp=new boolean[s.length()+1];dp[0]=true;for(int end=1;end<=s.length();end++)for(Object raw:list(d.get("words"))){String w=str(raw);if(w.length()<=end&&dp[end-w.length()]&&s.substring(end-w.length(),end).equals(w)){dp[end]=true;break;}}return dp[s.length()];
    }
}
