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
String s=str(d.get("text"));int n=(int)num(d.get("rows"));if(n==1||n>=s.length())return s;StringBuilder[] buckets=new StringBuilder[n];for(int i=0;i<n;i++)buckets[i]=new StringBuilder();int row=0,dir=1;for(char c:s.toCharArray()){buckets[row].append(c);if(row==0)dir=1;else if(row==n-1)dir=-1;row+=dir;}StringBuilder out=new StringBuilder();for(StringBuilder b:buckets)out.append(b);return out.toString();
    }
}
