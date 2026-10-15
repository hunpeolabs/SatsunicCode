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
List<Object> words=list(d.get("words"));String target=str(d.get("target"));int width=words.isEmpty()?0:str(words.get(0)).length();long[][] count=new long[width][26];for(Object raw:words){String w=str(raw);for(int c=0;c<width;c++)count[c][w.charAt(c)-'a']++;}long[] dp=new long[target.length()+1];dp[0]=1;for(int col=0;col<width;col++)for(int t=target.length();t>=1;t--)dp[t]=(dp[t]+dp[t-1]*count[col][target.charAt(t-1)-'a'])%1000000007L;return dp[target.length()];
    }
}
