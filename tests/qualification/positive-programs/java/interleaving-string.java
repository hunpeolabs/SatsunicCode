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
String a=str(d.get("a")),b=str(d.get("b")),s=str(d.get("text"));if(a.length()+b.length()!=s.length())return false;boolean[] dp=new boolean[b.length()+1];dp[0]=true;for(int i=0;i<=a.length();i++)for(int j=0;j<=b.length();j++)if(i>0||j>0)dp[j]=i>0&&dp[j]&&a.charAt(i-1)==s.charAt(i+j-1)||j>0&&dp[j-1]&&b.charAt(j-1)==s.charAt(i+j-1);return dp[b.length()];
    }
}
