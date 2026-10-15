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
String s=str(d.get("text")),v="aeiou";int k=(int)num(d.get("k")),count=0,best=0;if(k>s.length())return 0;for(int i=0;i<s.length();i++){if(v.indexOf(s.charAt(i))>=0)count++;if(i>=k&&v.indexOf(s.charAt(i-k))>=0)count--;if(i>=k-1)best=Math.max(best,count);}return best;
    }
}
