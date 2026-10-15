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
String s=str(d.get("text")),p=str(d.get("pattern"));boolean[][] dp=new boolean[s.length()+1][p.length()+1];dp[0][0]=true;for(int j=2;j<=p.length();j++)if(p.charAt(j-1)=='*')dp[0][j]=dp[0][j-2];for(int i=1;i<=s.length();i++)for(int j=1;j<=p.length();j++){char token=p.charAt(j-1);if(token=='*')dp[i][j]=dp[i][j-2]||((p.charAt(j-2)=='.'||p.charAt(j-2)==s.charAt(i-1))&&dp[i-1][j]);else dp[i][j]=(token=='.'||token==s.charAt(i-1))&&dp[i-1][j-1];}return dp[s.length()][p.length()];
    }
}
