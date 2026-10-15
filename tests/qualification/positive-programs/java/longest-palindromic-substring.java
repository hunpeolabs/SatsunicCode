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
String s=str(d.get("text")),best="";for(int c=0;c<s.length();c++)for(int off=0;off<2;off++){int l=c,r=c+off;while(l>=0&&r<s.length()&&s.charAt(l)==s.charAt(r)){if(r-l+1>best.length())best=s.substring(l,r+1);l--;r++;}}return best;
    }
}
