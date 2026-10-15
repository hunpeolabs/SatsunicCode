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
int zeros=(int)num(d.get("zeros")),ones=(int)num(d.get("ones"));int[][] dp=new int[zeros+1][ones+1];for(Object raw:list(d.get("words"))){String s=str(raw);int cz=0,co=0;for(char c:s.toCharArray())if(c=='0')cz++;else co++;for(int z=zeros;z>=cz;z--)for(int o=ones;o>=co;o--)dp[z][o]=Math.max(dp[z][o],1+dp[z-cz][o-co]);}return dp[zeros][ones];
    }
}
