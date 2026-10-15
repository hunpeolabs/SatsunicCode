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
String s=str(d.get("bits"));int n=s.length();if(n==0)return 0;int zero=0,one=0,best=n;for(int i=0;i<2*n;i++){int bit=s.charAt(i%n)-'0';zero+=bit!=i%2?1:0;one+=bit==i%2?1:0;if(i>=n){int old=s.charAt((i-n)%n)-'0';zero-=old!=(i-n)%2?1:0;one-=old==(i-n)%2?1:0;}if(i>=n-1)best=Math.min(best,Math.min(zero,one));}return best;
    }
}
